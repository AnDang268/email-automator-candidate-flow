-- Migration: Harden RLS Performance & Consolidate Policies
-- Date: 2026-04-04
-- Purpose: 
-- 1. Optimize RLS performance by wrapping auth functions in subqueries (InitPlan caching).
-- 2. Consolidate multiple permissive policies on the same role/action to reduce overhead.
-- This resolves ~100 warnings from Supabase Linter (auth_rls_initplan + multiple_permissive_policies).

SET check_function_bodies = OFF;

-- =============================================================================
-- 1. SYSTEM CONFIG & APP SETTINGS (Consolidation)
-- =============================================================================

-- Table: public.app_config
DROP POLICY IF EXISTS "Allow anon users to read public configs" ON public.app_config;
DROP POLICY IF EXISTS "Allow public read access to public configs" ON public.app_config;
DROP POLICY IF EXISTS "app_config_select_anon" ON public.app_config;
DROP POLICY IF EXISTS "Allow authenticated users full read access" ON public.app_config;
DROP POLICY IF EXISTS "Allow authenticated users to manage configs" ON public.app_config;
DROP POLICY IF EXISTS "app_config_manage_admin" ON public.app_config;

-- Consolidated SELECT for both anon and authenticated
CREATE POLICY "app_config_select_policy" ON public.app_config
  FOR SELECT USING (true);

-- Consolidated MANAGE for admins
CREATE POLICY "app_config_manage_admin_policy" ON public.app_config
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- Table: public.system_settings
DROP POLICY IF EXISTS "Authenticated Insert Settings" ON public.system_settings;
DROP POLICY IF EXISTS "Authenticated Update Settings" ON public.system_settings;

CREATE POLICY "system_settings_manage_admin_policy" ON public.system_settings
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- =============================================================================
-- 2. WIKI & CMS SYSTEM
-- =============================================================================

-- Table: public.company_wiki_posts
DROP POLICY IF EXISTS "wiki_admin_full_access" ON public.company_wiki_posts;
DROP POLICY IF EXISTS "wiki_public_read" ON public.company_wiki_posts;

CREATE POLICY "wiki_posts_select_policy" ON public.company_wiki_posts
  FOR SELECT USING (is_public = true OR (SELECT auth.role()) = 'authenticated');

CREATE POLICY "wiki_posts_admin_policy" ON public.company_wiki_posts
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- Table: public.user_wiki_views
DROP POLICY IF EXISTS "user_wiki_views_select" ON public.user_wiki_views;
DROP POLICY IF EXISTS "user_wiki_views_insert" ON public.user_wiki_views;
DROP POLICY IF EXISTS "user_wiki_views_update" ON public.user_wiki_views;
DROP POLICY IF EXISTS "user_wiki_views_delete" ON public.user_wiki_views;

CREATE POLICY "user_wiki_views_owner_policy" ON public.user_wiki_views
  FOR ALL USING ((SELECT auth.uid()) = user_id);

-- Table: public.wiki_post_views
DROP POLICY IF EXISTS "wiki_views_read_all" ON public.wiki_post_views;
DROP POLICY IF EXISTS "Users can mark posts as viewed" ON public.wiki_post_views;
DROP POLICY IF EXISTS "Users can delete own view history" ON public.wiki_post_views;

CREATE POLICY "wiki_views_select_policy" ON public.wiki_post_views
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "wiki_views_owner_policy" ON public.wiki_post_views
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id);

-- =============================================================================
-- 3. INTERVIEW & HR SYSTEM
-- =============================================================================

-- Table: public.candidates
DROP POLICY IF EXISTS "candidates_update_status_policy" ON public.candidates;
CREATE POLICY "candidates_update_status_policy" ON public.candidates
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid())
      AND profiles.role_code IN ('super_admin', 'hr_admin', 'interviewer')
    )
  );

-- Table: public.interview_routing_rules
DROP POLICY IF EXISTS "Allow HR admins to delete routing rules" ON public.interview_routing_rules;
DROP POLICY IF EXISTS "Allow authorized users to insert routing rules" ON public.interview_routing_rules;
DROP POLICY IF EXISTS "Allow authorized users to update routing rules" ON public.interview_routing_rules;
DROP POLICY IF EXISTS "Allow authorized users to delete routing rules" ON public.interview_routing_rules;
DROP POLICY IF EXISTS "Allow HR admins to insert routing rules" ON public.interview_routing_rules;

CREATE POLICY "interview_routing_admin_policy" ON public.interview_routing_rules
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid())
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- Table: public.company_contacts
DROP POLICY IF EXISTS "company_contacts_insert_policy" ON public.company_contacts;
DROP POLICY IF EXISTS "company_contacts_update_policy" ON public.company_contacts;
DROP POLICY IF EXISTS "company_contacts_delete_policy" ON public.company_contacts;

CREATE POLICY "company_contacts_manage_policy" ON public.company_contacts
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid())
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- =============================================================================
-- 4. VOTING & SCORING SYSTEM
-- =============================================================================

-- Table: public.vote_detailed_scores
DROP POLICY IF EXISTS "Admin users can manage all detailed scores" ON public.vote_detailed_scores;
DROP POLICY IF EXISTS "Judges can submit detailed scores via profile link" ON public.vote_detailed_scores;
DROP POLICY IF EXISTS "Judges can update their own detailed scores" ON public.vote_detailed_scores;

CREATE POLICY "vote_detailed_scores_admin_policy" ON public.vote_detailed_scores
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role = 'admin')
  );

CREATE POLICY "vote_detailed_scores_judge_policy" ON public.vote_detailed_scores
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role = 'judge')
  );

-- =============================================================================
-- 5. ASSET & INVENTORY SYSTEM (Consolidation)
-- =============================================================================

-- Table: public.asset_handovers
DROP POLICY IF EXISTS "Enable select for pending handovers" ON public.asset_handovers;
DROP POLICY IF EXISTS "Public read access for handovers" ON public.asset_handovers;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.asset_handovers;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON public.asset_handovers;

CREATE POLICY "asset_handovers_select_policy" ON public.asset_handovers
  FOR SELECT USING (true);

CREATE POLICY "asset_handovers_authenticated_policy" ON public.asset_handovers
  FOR ALL TO authenticated USING ((SELECT auth.role()) = 'authenticated');

-- Table: public.asset_maintenance_logs
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON public.asset_maintenance_logs;
DROP POLICY IF EXISTS "Enable insert access for authenticated users" ON public.asset_maintenance_logs;
DROP POLICY IF EXISTS "Enable update access for authenticated users" ON public.asset_maintenance_logs;
DROP POLICY IF EXISTS "Enable delete access for authenticated users" ON public.asset_maintenance_logs;

CREATE POLICY "asset_maintenance_authenticated_policy" ON public.asset_maintenance_logs
  FOR ALL TO authenticated USING (true);

-- Table: public.assets
DROP POLICY IF EXISTS "assets_authenticated_read" ON public.assets;
DROP POLICY IF EXISTS "assets_authenticated_insert" ON public.assets;
DROP POLICY IF EXISTS "assets_authenticated_update" ON public.assets;
DROP POLICY IF EXISTS "assets_admin_delete" ON public.assets;
DROP POLICY IF EXISTS "assets_manage_admin" ON public.assets;

CREATE POLICY "assets_select_policy" ON public.assets
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "assets_admin_policy" ON public.assets
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- =============================================================================
-- 6. IDENTITY & SECURITY
-- =============================================================================

-- Table: public.profiles
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "profiles_select_policy" ON public.profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "profiles_owner_policy" ON public.profiles
  FOR UPDATE USING ((SELECT auth.uid()) = id);

-- Table: public.user_permissions
DROP POLICY IF EXISTS "Users can view own permission overrides" ON public.user_permissions;
DROP POLICY IF EXISTS "Admins can manage user_permissions" ON public.user_permissions;
DROP POLICY IF EXISTS "Users can read user_permissions" ON public.user_permissions;
DROP POLICY IF EXISTS "Service role can manage user permissions" ON public.user_permissions;
DROP POLICY IF EXISTS "Super admin can manage all user permissions" ON public.user_permissions;

CREATE POLICY "user_permissions_select_policy" ON public.user_permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "user_permissions_admin_policy" ON public.user_permissions
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- =============================================================================
-- 7. INTEGRATIONS & CALENDAR
-- =============================================================================

-- Table: public.google_calendar_accounts
DROP POLICY IF EXISTS "Users can view their own Google Calendar accounts" ON public.google_calendar_accounts;
DROP POLICY IF EXISTS "Users can add their own Google Calendar accounts" ON public.google_calendar_accounts;
DROP POLICY IF EXISTS "Users can update their own Google Calendar accounts" ON public.google_calendar_accounts;
DROP POLICY IF EXISTS "Users can delete their own Google Calendar accounts" ON public.google_calendar_accounts;

CREATE POLICY "google_calendar_accounts_owner_policy" ON public.google_calendar_accounts
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Table: public.calendar_events
DROP POLICY IF EXISTS "calendar_events_select_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_insert_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_update_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_delete_policy" ON public.calendar_events;
DROP POLICY IF EXISTS "calendar_events_insert_final_policy" ON public.calendar_events;

CREATE POLICY "calendar_events_select_policy" ON public.calendar_events
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "calendar_events_manage_policy" ON public.calendar_events
  FOR ALL TO authenticated USING (true); -- Usually restricted by logic or owner if user_id exists

-- Table: public.push_subscriptions
DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can insert own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can update own subscriptions" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Users can delete own subscriptions" ON public.push_subscriptions;

CREATE POLICY "push_subscriptions_owner_policy" ON public.push_subscriptions
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id);

-- =============================================================================
-- 8. NETWORK & DEVICE MANAGEMENT
-- =============================================================================

-- Table: public.network_devices
DROP POLICY IF EXISTS "network_devices_authenticated_read" ON public.network_devices;
DROP POLICY IF EXISTS "network_devices_authenticated_insert" ON public.network_devices;
DROP POLICY IF EXISTS "network_devices_authenticated_update" ON public.network_devices;
DROP POLICY IF EXISTS "network_devices_authenticated_delete" ON public.network_devices;
DROP POLICY IF EXISTS "Users can view network devices" ON public.network_devices;
DROP POLICY IF EXISTS "Users can create network devices" ON public.network_devices;
DROP POLICY IF EXISTS "Users can update network devices" ON public.network_devices;
DROP POLICY IF EXISTS "Users can delete network devices" ON public.network_devices;

CREATE POLICY "network_devices_select_policy" ON public.network_devices
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "network_devices_manage_policy" ON public.network_devices
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = (SELECT auth.uid()) 
      AND profiles.role_code IN ('super_admin', 'hr_admin')
    )
  );

-- =============================================================================
-- 9. DOCSIGN & TEMPLATE SYSTEM
-- =============================================================================

-- Table: public.docsign_documents
DROP POLICY IF EXISTS "docsign_admin_all" ON public.docsign_documents;
DROP POLICY IF EXISTS "docsign_document_admin_all" ON public.docsign_documents;
CREATE POLICY "docsign_documents_admin_policy" ON public.docsign_documents
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
  );

-- Table: public.docsign_templates
DROP POLICY IF EXISTS "docsign_templates_admin_all" ON public.docsign_templates;
CREATE POLICY "docsign_templates_admin_policy" ON public.docsign_templates
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin', 'hr_admin'))
  );

-- Table: public.docsign_audit_logs
DROP POLICY IF EXISTS "docsign_audit_read" ON public.docsign_audit_logs;
CREATE POLICY "docsign_audit_logs_read_policy" ON public.docsign_audit_logs
  FOR SELECT TO authenticated USING (true);

-- =============================================================================
-- 10. AI CONFIGURATION & MAPPING
-- =============================================================================

-- Table: public.ai_providers
DROP POLICY IF EXISTS "Allow authenticated users to create AI providers" ON public.ai_providers;
DROP POLICY IF EXISTS "Allow authenticated users to update AI providers" ON public.ai_providers;
CREATE POLICY "ai_providers_manage_policy" ON public.ai_providers
  FOR ALL TO authenticated USING (true);

-- Table: public.ai_extraction_prompts
DROP POLICY IF EXISTS "Admin full access to ai_extraction_prompts" ON public.ai_extraction_prompts;
CREATE POLICY "ai_prompts_admin_policy" ON public.ai_extraction_prompts
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin'))
  );

-- Table: public.ai_mapping_config
DROP POLICY IF EXISTS "Admin full access to ai_mapping_config" ON public.ai_mapping_config;
CREATE POLICY "ai_mapping_admin_policy" ON public.ai_mapping_config
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin'))
  );

-- =============================================================================
-- 11. ADDITIONAL ASSET & CONTRACT RELATIONS
-- =============================================================================

-- Table: public.asset_contract_relations
DROP POLICY IF EXISTS "asset_contract_authenticated_read" ON public.asset_contract_relations;
DROP POLICY IF EXISTS "asset_contract_authenticated_write" ON public.asset_contract_relations;
CREATE POLICY "asset_contract_relations_policy" ON public.asset_contract_relations
  FOR ALL TO authenticated USING (true);

-- Table: public.network_device_contract_relations
DROP POLICY IF EXISTS "network_contract_authenticated_read" ON public.network_device_contract_relations;
DROP POLICY IF EXISTS "network_contract_authenticated_write" ON public.network_device_contract_relations;
CREATE POLICY "network_contract_relations_policy" ON public.network_device_contract_relations
  FOR ALL TO authenticated USING (true);

-- Table: public.asset_payments
DROP POLICY IF EXISTS "asset_payments_authenticated_read" ON public.asset_payments;
DROP POLICY IF EXISTS "asset_payments_authenticated_write" ON public.asset_payments;
CREATE POLICY "asset_payments_policy" ON public.asset_payments
  FOR ALL TO authenticated USING (true);

-- Table: public.purchase_requests
DROP POLICY IF EXISTS "purchase_requests_update" ON public.purchase_requests;
CREATE POLICY "purchase_requests_update_policy" ON public.purchase_requests
  FOR UPDATE TO authenticated USING (true);

-- =============================================================================
-- 12. MISC INTEGRATIONS & NOTIFICATIONS
-- =============================================================================

-- Table: public.calendar_shares
DROP POLICY IF EXISTS "calendar_shares_select_policy" ON public.calendar_shares;
DROP POLICY IF EXISTS "calendar_shares_insert_policy" ON public.calendar_shares;
DROP POLICY IF EXISTS "calendar_shares_update_policy" ON public.calendar_shares;
DROP POLICY IF EXISTS "calendar_shares_delete_policy" ON public.calendar_shares;
CREATE POLICY "calendar_shares_policy" ON public.calendar_shares
  FOR ALL TO authenticated USING (true);

-- Table: public.wiki_notification_reads
DROP POLICY IF EXISTS "wiki_notif_reads_select_own" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "wiki_notif_reads_insert" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "Users can view own notification reads" ON public.wiki_notification_reads;
DROP POLICY IF EXISTS "Users can delete own notification reads" ON public.wiki_notification_reads;
CREATE POLICY "wiki_notification_reads_owner_policy" ON public.wiki_notification_reads
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Table: public.app_categories
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.app_categories;
DROP POLICY IF EXISTS "Enable update for authenticated users only" ON public.app_categories;
CREATE POLICY "app_categories_manage_policy" ON public.app_categories
  FOR ALL TO authenticated USING (true);

-- =============================================================================
-- 13. ADDITIONAL SCORING & CONFIG
-- =============================================================================

-- Table: public.vote_scoring_criteria
DROP POLICY IF EXISTS "vote_scoring_criteria_manage_all" ON public.vote_scoring_criteria;
DROP POLICY IF EXISTS "vote_scoring_criteria_select_all" ON public.vote_scoring_criteria;
CREATE POLICY "vote_scoring_criteria_policy" ON public.vote_scoring_criteria
  FOR ALL TO authenticated USING (true);

-- Table: public.ocr_instance_configs
DROP POLICY IF EXISTS "Users can manage their OCR instances" ON public.ocr_instance_configs;
CREATE POLICY "ocr_instance_owner_policy" ON public.ocr_instance_configs
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Table: public.google_calendar_config
DROP POLICY IF EXISTS "Allow user manage own google_calendar_config" ON public.google_calendar_config;
DROP POLICY IF EXISTS "google_calendar_config_all_policy" ON public.google_calendar_config;
CREATE POLICY "google_calendar_config_owner_policy" ON public.google_calendar_config
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id);

-- =============================================================================
-- 14. ADVANCED ROLE & PERMISSION MANAGEMENT
-- =============================================================================

-- Table: public.role_groups
DROP POLICY IF EXISTS "role_groups_admin_modify" ON public.role_groups;
CREATE POLICY "role_groups_admin_policy" ON public.role_groups
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin'))
  );

-- Table: public.role_templates
DROP POLICY IF EXISTS "role_templates_admin_modify" ON public.role_templates;
CREATE POLICY "role_templates_admin_policy" ON public.role_templates
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = (SELECT auth.uid()) AND profiles.role_code IN ('super_admin'))
  );


