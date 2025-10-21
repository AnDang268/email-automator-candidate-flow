-- =============================================================================
-- RLS POLICIES FOR ACTUAL SCHEMA
-- DATE: 2025-10-11
-- Based on ACTUAL tables in production database
-- =============================================================================

-- =============================================================================
-- STEP 1: Drop old policies from key tables
-- =============================================================================

-- Drop old policies with wrong naming
DO $$
DECLARE
    r RECORD;
    tables_to_clean TEXT[] := ARRAY[
        'app_config',
        'candidates',
        'applications',
        'basic_assets',
        'user_resources',
        'contracts',
        'email_templates',
        'email_logs',
        'departments',
        'interviewers',
        'positions',
        'users',
        'profiles'
    ];
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY tables_to_clean
    LOOP
        FOR r IN (
            SELECT policyname
            FROM pg_policies
            WHERE tablename = table_name
            AND schemaname = 'public'
        )
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, table_name);
        END LOOP;
    END LOOP;
END $$;

-- =============================================================================
-- STEP 2: Create policies for APP_CONFIG (most critical)
-- =============================================================================

CREATE POLICY "app_config_select_authenticated"
ON public.app_config FOR SELECT TO authenticated
USING (true);

CREATE POLICY "app_config_insert_authenticated"
ON public.app_config FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "app_config_update_authenticated"
ON public.app_config FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "app_config_delete_authenticated"
ON public.app_config FOR DELETE TO authenticated
USING (true);

CREATE POLICY "app_config_select_anon_public"
ON public.app_config FOR SELECT TO anon
USING (is_public = true OR is_public IS NULL);

-- =============================================================================
-- STEP 3: Create policies for CANDIDATES
-- =============================================================================

CREATE POLICY "candidates_select_authenticated"
ON public.candidates FOR SELECT TO authenticated
USING (true);

CREATE POLICY "candidates_insert_authenticated"
ON public.candidates FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "candidates_update_authenticated"
ON public.candidates FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "candidates_delete_authenticated"
ON public.candidates FOR DELETE TO authenticated
USING (true);

CREATE POLICY "candidates_select_anon"
ON public.candidates FOR SELECT TO anon
USING (true);

-- =============================================================================
-- STEP 4: Create policies for APPLICATIONS
-- =============================================================================

CREATE POLICY "applications_select_authenticated"
ON public.applications FOR SELECT TO authenticated
USING (true);

CREATE POLICY "applications_insert_authenticated"
ON public.applications FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "applications_update_authenticated"
ON public.applications FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "applications_delete_authenticated"
ON public.applications FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 5: Create policies for BASIC_ASSETS
-- =============================================================================

CREATE POLICY "basic_assets_select_authenticated"
ON public.basic_assets FOR SELECT TO authenticated
USING (true);

CREATE POLICY "basic_assets_insert_authenticated"
ON public.basic_assets FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "basic_assets_update_authenticated"
ON public.basic_assets FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "basic_assets_delete_authenticated"
ON public.basic_assets FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 6: Create policies for USER_RESOURCES
-- =============================================================================

CREATE POLICY "user_resources_select_authenticated"
ON public.user_resources FOR SELECT TO authenticated
USING (true);

CREATE POLICY "user_resources_insert_authenticated"
ON public.user_resources FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "user_resources_update_authenticated"
ON public.user_resources FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "user_resources_delete_authenticated"
ON public.user_resources FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 7: Create policies for CONTRACTS
-- =============================================================================

CREATE POLICY "contracts_select_authenticated"
ON public.contracts FOR SELECT TO authenticated
USING (true);

CREATE POLICY "contracts_insert_authenticated"
ON public.contracts FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "contracts_update_authenticated"
ON public.contracts FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "contracts_delete_authenticated"
ON public.contracts FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 8: Create policies for EMAIL_TEMPLATES
-- =============================================================================

CREATE POLICY "email_templates_select_authenticated"
ON public.email_templates FOR SELECT TO authenticated
USING (true);

CREATE POLICY "email_templates_insert_authenticated"
ON public.email_templates FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "email_templates_update_authenticated"
ON public.email_templates FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "email_templates_delete_authenticated"
ON public.email_templates FOR DELETE TO authenticated
USING (true);

CREATE POLICY "email_templates_select_anon"
ON public.email_templates FOR SELECT TO anon
USING (true);

-- =============================================================================
-- STEP 9: Create policies for EMAIL_LOGS
-- =============================================================================

CREATE POLICY "email_logs_select_authenticated"
ON public.email_logs FOR SELECT TO authenticated
USING (true);

CREATE POLICY "email_logs_insert_authenticated"
ON public.email_logs FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "email_logs_update_authenticated"
ON public.email_logs FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "email_logs_delete_authenticated"
ON public.email_logs FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 10: Create policies for DEPARTMENTS
-- =============================================================================

CREATE POLICY "departments_select_authenticated"
ON public.departments FOR SELECT TO authenticated
USING (true);

CREATE POLICY "departments_insert_authenticated"
ON public.departments FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "departments_update_authenticated"
ON public.departments FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "departments_delete_authenticated"
ON public.departments FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 11: Create policies for INTERVIEWERS
-- =============================================================================

CREATE POLICY "interviewers_select_authenticated"
ON public.interviewers FOR SELECT TO authenticated
USING (true);

CREATE POLICY "interviewers_insert_authenticated"
ON public.interviewers FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "interviewers_update_authenticated"
ON public.interviewers FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "interviewers_delete_authenticated"
ON public.interviewers FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 12: Create policies for POSITIONS
-- =============================================================================

CREATE POLICY "positions_select_authenticated"
ON public.positions FOR SELECT TO authenticated
USING (true);

CREATE POLICY "positions_insert_authenticated"
ON public.positions FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "positions_update_authenticated"
ON public.positions FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "positions_delete_authenticated"
ON public.positions FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 13: Create policies for VOTE tables (critical for voting features)
-- =============================================================================

CREATE POLICY "vote_votes_select_authenticated"
ON public.vote_votes FOR SELECT TO authenticated
USING (true);

CREATE POLICY "vote_votes_insert_authenticated"
ON public.vote_votes FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "vote_votes_update_authenticated"
ON public.vote_votes FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "vote_votes_delete_authenticated"
ON public.vote_votes FOR DELETE TO authenticated
USING (true);

-- vote_settings
CREATE POLICY "vote_settings_select_authenticated"
ON public.vote_settings FOR SELECT TO authenticated
USING (true);

CREATE POLICY "vote_settings_insert_authenticated"
ON public.vote_settings FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "vote_settings_update_authenticated"
ON public.vote_settings FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "vote_settings_delete_authenticated"
ON public.vote_settings FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- STEP 14: Create policies for PROFILES (Supabase auth)
-- =============================================================================

CREATE POLICY "profiles_select_authenticated"
ON public.profiles FOR SELECT TO authenticated
USING (true);

CREATE POLICY "profiles_insert_authenticated"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "profiles_update_authenticated"
ON public.profiles FOR UPDATE TO authenticated
USING (true) WITH CHECK (true);

CREATE POLICY "profiles_delete_authenticated"
ON public.profiles FOR DELETE TO authenticated
USING (true);

-- =============================================================================
-- VERIFICATION
-- =============================================================================
-- Run after migration:
-- SELECT tablename, COUNT(*) as policy_count
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- AND tablename IN ('app_config', 'candidates', 'applications')
-- GROUP BY tablename
-- ORDER BY tablename;
--
-- Expected: Each table should have 4-5 policies

-- =============================================================================
-- MIGRATION COMPLETE
-- Applied to ACTUAL production schema
-- =============================================================================
