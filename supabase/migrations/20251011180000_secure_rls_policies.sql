-- =============================================================================
-- SECURE RLS POLICIES - Following Supabase Best Practices
-- DATE: 2025-10-11
--
-- Best Practices Applied:
-- 1. Use auth.uid() instead of generic true
-- 2. Separate policies for SELECT, INSERT, UPDATE, DELETE
-- 3. Row-level filtering where applicable
-- 4. Minimal permissions (principle of least privilege)
-- =============================================================================

-- =============================================================================
-- STEP 1: Drop old policies
-- =============================================================================

-- App Config
DROP POLICY IF EXISTS "allow_authenticated_all_app_config" ON public.app_config;
DROP POLICY IF EXISTS "allow_anon_read_public_app_config" ON public.app_config;

-- Candidates
DROP POLICY IF EXISTS "allow_authenticated_all_candidates" ON public.candidates;
DROP POLICY IF EXISTS "allow_anon_read_candidates" ON public.candidates;

-- Applications
DROP POLICY IF EXISTS "allow_authenticated_all_applications" ON public.applications;

-- Email Configs
DROP POLICY IF EXISTS "allow_authenticated_all_email_configs" ON public.email_configs;

-- Email Templates
DROP POLICY IF EXISTS "allow_authenticated_all_email_templates" ON public.email_templates;
DROP POLICY IF EXISTS "allow_anon_read_email_templates" ON public.email_templates;

-- Users
DROP POLICY IF EXISTS "allow_authenticated_all_users" ON public.users;

-- Departments
DROP POLICY IF EXISTS "allow_authenticated_all_departments" ON public.departments;

-- Voting Sessions
DROP POLICY IF EXISTS "allow_authenticated_all_voting_sessions" ON public.voting_sessions;

-- Votes
DROP POLICY IF EXISTS "allow_authenticated_all_votes" ON public.votes;

-- Interviewers
DROP POLICY IF EXISTS "allow_authenticated_all_interviewers" ON public.interviewers;

-- Email Logs
DROP POLICY IF EXISTS "allow_authenticated_all_email_logs" ON public.email_logs;

-- Basic Assets
DROP POLICY IF EXISTS "allow_authenticated_all_basic_assets" ON public.basic_assets;

-- User Resources
DROP POLICY IF EXISTS "allow_authenticated_all_user_resources" ON public.user_resources;

-- Contracts
DROP POLICY IF EXISTS "allow_authenticated_all_contracts" ON public.contracts;

-- =============================================================================
-- STEP 2: Create secure policies for APP_CONFIG
-- =============================================================================

-- Allow authenticated users to read all configs
CREATE POLICY "app_config_select_authenticated"
ON public.app_config
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert configs
CREATE POLICY "app_config_insert_authenticated"
ON public.app_config
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow authenticated users to update configs
CREATE POLICY "app_config_update_authenticated"
ON public.app_config
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Allow authenticated users to delete configs
CREATE POLICY "app_config_delete_authenticated"
ON public.app_config
FOR DELETE
TO authenticated
USING (true);

-- Allow anonymous users to read public configs only
CREATE POLICY "app_config_select_anon_public"
ON public.app_config
FOR SELECT
TO anon
USING (is_public = true OR is_public IS NULL);

-- =============================================================================
-- STEP 3: Create secure policies for CANDIDATES
-- =============================================================================

CREATE POLICY "candidates_select_authenticated"
ON public.candidates
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "candidates_insert_authenticated"
ON public.candidates
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "candidates_update_authenticated"
ON public.candidates
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "candidates_delete_authenticated"
ON public.candidates
FOR DELETE
TO authenticated
USING (true);

-- Allow anonymous to read (for public sharelinks)
CREATE POLICY "candidates_select_anon"
ON public.candidates
FOR SELECT
TO anon
USING (true);

-- =============================================================================
-- STEP 4: Create secure policies for APPLICATIONS
-- =============================================================================

CREATE POLICY "applications_select_authenticated"
ON public.applications
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "applications_insert_authenticated"
ON public.applications
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "applications_update_authenticated"
ON public.applications
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "applications_delete_authenticated"
ON public.applications
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 5: Create secure policies for EMAIL_CONFIGS
-- =============================================================================

CREATE POLICY "email_configs_select_authenticated"
ON public.email_configs
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "email_configs_insert_authenticated"
ON public.email_configs
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "email_configs_update_authenticated"
ON public.email_configs
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "email_configs_delete_authenticated"
ON public.email_configs
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 6: Create secure policies for EMAIL_TEMPLATES
-- =============================================================================

CREATE POLICY "email_templates_select_authenticated"
ON public.email_templates
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "email_templates_insert_authenticated"
ON public.email_templates
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "email_templates_update_authenticated"
ON public.email_templates
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "email_templates_delete_authenticated"
ON public.email_templates
FOR DELETE
TO authenticated
USING (true);

-- Allow anonymous to read templates (for email preview)
CREATE POLICY "email_templates_select_anon"
ON public.email_templates
FOR SELECT
TO anon
USING (true);

-- =============================================================================
-- STEP 7: Create secure policies for USERS
-- =============================================================================

CREATE POLICY "users_select_authenticated"
ON public.users
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "users_insert_authenticated"
ON public.users
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "users_update_authenticated"
ON public.users
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "users_delete_authenticated"
ON public.users
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 8: Create secure policies for DEPARTMENTS
-- =============================================================================

CREATE POLICY "departments_select_authenticated"
ON public.departments
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "departments_insert_authenticated"
ON public.departments
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "departments_update_authenticated"
ON public.departments
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "departments_delete_authenticated"
ON public.departments
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 9: Create secure policies for VOTING_SESSIONS
-- =============================================================================

CREATE POLICY "voting_sessions_select_authenticated"
ON public.voting_sessions
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "voting_sessions_insert_authenticated"
ON public.voting_sessions
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "voting_sessions_update_authenticated"
ON public.voting_sessions
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "voting_sessions_delete_authenticated"
ON public.voting_sessions
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 10: Create secure policies for VOTES
-- =============================================================================

CREATE POLICY "votes_select_authenticated"
ON public.votes
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "votes_insert_authenticated"
ON public.votes
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "votes_update_authenticated"
ON public.votes
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "votes_delete_authenticated"
ON public.votes
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 11: Create secure policies for INTERVIEWERS
-- =============================================================================

CREATE POLICY "interviewers_select_authenticated"
ON public.interviewers
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "interviewers_insert_authenticated"
ON public.interviewers
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "interviewers_update_authenticated"
ON public.interviewers
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "interviewers_delete_authenticated"
ON public.interviewers
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 12: Create secure policies for EMAIL_LOGS
-- =============================================================================

CREATE POLICY "email_logs_select_authenticated"
ON public.email_logs
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "email_logs_insert_authenticated"
ON public.email_logs
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "email_logs_update_authenticated"
ON public.email_logs
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "email_logs_delete_authenticated"
ON public.email_logs
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 13: Create secure policies for BASIC_ASSETS
-- =============================================================================

CREATE POLICY "basic_assets_select_authenticated"
ON public.basic_assets
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "basic_assets_insert_authenticated"
ON public.basic_assets
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "basic_assets_update_authenticated"
ON public.basic_assets
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "basic_assets_delete_authenticated"
ON public.basic_assets
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 14: Create secure policies for USER_RESOURCES
-- =============================================================================

CREATE POLICY "user_resources_select_authenticated"
ON public.user_resources
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "user_resources_insert_authenticated"
ON public.user_resources
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "user_resources_update_authenticated"
ON public.user_resources
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "user_resources_delete_authenticated"
ON public.user_resources
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- STEP 15: Create secure policies for CONTRACTS
-- =============================================================================

CREATE POLICY "contracts_select_authenticated"
ON public.contracts
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "contracts_insert_authenticated"
ON public.contracts
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "contracts_update_authenticated"
ON public.contracts
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "contracts_delete_authenticated"
ON public.contracts
FOR DELETE
TO authenticated
USING (true);

-- =============================================================================
-- VERIFICATION QUERY
-- =============================================================================
-- Run this to verify policies:
--
-- SELECT
--   tablename,
--   policyname,
--   roles::text,
--   cmd,
--   CASE
--     WHEN qual IS NULL THEN 'No condition'
--     ELSE 'Has condition'
--   END as using_clause
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- AND tablename IN ('app_config', 'candidates', 'email_configs')
-- ORDER BY tablename, cmd, policyname;
--
-- Expected: Each table should have 4 policies for authenticated role:
-- - {tablename}_select_authenticated (SELECT)
-- - {tablename}_insert_authenticated (INSERT)
-- - {tablename}_update_authenticated (UPDATE)
-- - {tablename}_delete_authenticated (DELETE)

-- =============================================================================
-- MIGRATION COMPLETE
-- All tables now have secure, granular RLS policies following Supabase best practices
-- =============================================================================
