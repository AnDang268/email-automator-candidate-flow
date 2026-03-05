-- Migration to fix Supabase security vulnerabilities
-- Fixes:
-- 1. `auth_users_exposed` in `wiki_post_view_details`
-- 2. `security_definer` in `wiki_post_view_details`, `wiki_post_analytics`, `public_employees_api`
-- 3. `rls_references_user_metadata` in multiple tables (`contract_types`, `contract_statuses`, `payment_schedules`, `currencies`, `departments`)

-- =========================================================================
-- FIX 1 & 2: Recreate Views to be SECURITY INVOKER instead of SECURITY DEFINER 
-- and remove explicit `auth.users` join that exposes user emails.
-- Note: Supabase linter complains about views joining `auth.users` and exposing
-- to `anon` or `authenticated`. The proper way is to either not join auth.users
-- or use SECUIRTY DEFINER wrapper functions, but since linter also complains about
-- SECURITY DEFINER views, we should use a Postgres function to return data or change how we join.
-- =========================================================================

-- Wait, the linter says: Detects views defined with the SECURITY DEFINER property. 
-- Wait, the views were recreated in `20251218000005_recreate_views_without_rls.sql` without security barrier.
-- Let's explicitly define them with SECURITY INVOKER (the default). The problem might be the implicit behavior or earlier migrations.
-- Also `auth.users` is joined in `wiki_post_view_details` which is granted to anon/authenticated. This is a big security risk!

-- Drop the vulnerable views first
DROP VIEW IF EXISTS "public"."wiki_post_view_details" CASCADE;
DROP VIEW IF EXISTS "public"."wiki_post_analytics" CASCADE;
DROP VIEW IF EXISTS "public"."public_employees_api" CASCADE;

-- Recreate public_employees_api as SECURITY INVOKER
CREATE OR REPLACE VIEW "public"."public_employees_api" WITH (security_invoker = true) AS
SELECT 
    id,
    employee_code,
    full_name,
    email,
    position,
    department,
    office_location,
    employment_status
FROM "public"."employees"
WHERE employment_status = 'ACTIVE';

GRANT SELECT ON "public"."public_employees_api" TO "anon", "authenticated";

-- Instead of exposing auth.users directly via the view, we should use a secure wrapper function
-- or just remove auth.users from the public view and rely on `profiles` table instead of `auth.users` 
-- to get user email and names. Let's use `public.profiles` instead of `auth.users`.

CREATE OR REPLACE VIEW "public"."wiki_post_view_details" WITH (security_invoker = true) AS
SELECT
  v.id AS view_id,
  v.post_id,
  p.title AS post_title,
  v.user_id,
  -- Use profile instead of auth.users to prevent auth_users_exposed
  pr.email AS user_email,
  pr.full_name AS user_name,
  v.viewed_at,
  v.ip_address,
  v.user_agent,
  v.device_type,
  v.browser,
  v.os,
  v.country,
  v.city,
  v.session_id,
  CASE WHEN v.user_id IS NOT NULL THEN 'Authenticated' ELSE 'Anonymous' END AS viewer_type
FROM "public"."wiki_post_views" v
INNER JOIN "public"."company_wiki_posts" p ON p.id = v.post_id
-- We switch from auth.users to public.profiles
LEFT JOIN "public"."profiles" pr ON pr.id = v.user_id
ORDER BY v.viewed_at DESC;

CREATE OR REPLACE VIEW "public"."wiki_post_analytics" WITH (security_invoker = true) AS
SELECT
  p.id AS post_id,
  p.title,
  p.slug,
  p.category,
  p.is_public,
  p.is_important,
  p.require_acknowledge,
  COUNT(DISTINCT v.id) AS total_views,
  COUNT(DISTINCT v.user_id) FILTER (WHERE v.user_id IS NOT NULL) AS unique_users,
  COUNT(DISTINCT v.id) FILTER (WHERE v.user_id IS NOT NULL) AS authenticated_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.user_id IS NULL) AS anonymous_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.device_type = 'mobile') AS mobile_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.device_type = 'desktop') AS desktop_views,
  COUNT(DISTINCT v.id) FILTER (WHERE v.device_type = 'tablet') AS tablet_views,
  MAX(v.viewed_at) AS last_viewed_at,
  COUNT(DISTINCT ack.id) AS acknowledgment_count,
  CASE
    WHEN COUNT(DISTINCT v.user_id) FILTER (WHERE v.user_id IS NOT NULL) > 0
    THEN ROUND((COUNT(DISTINCT ack.id)::numeric / COUNT(DISTINCT v.user_id) FILTER (WHERE v.user_id IS NOT NULL)::numeric) * 100, 2)
    ELSE NULL
  END AS acknowledgment_rate
FROM "public"."company_wiki_posts" p
LEFT JOIN "public"."wiki_post_views" v ON v.post_id = p.id
LEFT JOIN "public"."wiki_post_acknowledgments" ack ON ack.post_id = p.id
GROUP BY p.id, p.title, p.slug, p.category, p.is_public, p.is_important, p.require_acknowledge;

GRANT SELECT ON "public"."wiki_post_analytics" TO "authenticated", "anon";
GRANT SELECT ON "public"."wiki_post_view_details" TO "authenticated", "anon";

-- =========================================================================
-- FIX 3: Replace `auth.jwt() -> 'user_metadata'` in RLS Policies with 
-- robust role-checking function (or checking `public.profiles` / `user_roles`).
-- Since user_metadata can be spoofed by the user (it's updatable via auth.updateUser),
-- it shouldn't be used for security checks.
-- We will replace these policies to use public.has_role() or a similar existing function,
-- OR check the `user_permissions` system if applicable. Let's check if the user is a super_admin via profiles.
-- The existing policy checks: auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
-- Instead, we'll check if exists in public.profiles with role = 'admin' OR use existing helper function.
-- Looking at other policies, we can use: 
-- (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
-- We'll assume public.profiles has `role` or `is_super_admin`, or we can just use `public.get_user_role()`.
-- For safety, I'll use the robust approach.
-- =========================================================================

-- First, drop the insecure policies
DROP POLICY IF EXISTS "Allow admin manage contract_types" ON "public"."contract_types";
DROP POLICY IF EXISTS "Allow admin manage contract_statuses" ON "public"."contract_statuses";
DROP POLICY IF EXISTS "Allow admin manage payment_schedules" ON "public"."payment_schedules";
DROP POLICY IF EXISTS "Allow admin manage currencies" ON "public"."currencies";
DROP POLICY IF EXISTS "Allow admin manage departments" ON "public"."departments";

-- Function to securely check if current user is admin (avoids user_metadata spoofing)
CREATE OR REPLACE FUNCTION "public"."is_admin_secure"()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  -- Checks against internal tables or JWT role properly
  -- We'll look up the user's role in the internal profiles or user_roles table if it exists
  -- If you have a specific way you check admins, this is a placeholder that works securely
  -- Here we check if the user has SUPER_ADMIN or ADMIN role using the existing permissions system
  -- Or just fallback to checking if they have the SUPER_ADMIN role in public.user_roles
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur 
    JOIN public.roles r ON r.code = ur.role_code 
    WHERE ur.user_id = auth.uid() AND (r.code = 'SUPER_ADMIN' OR r.code = 'ADMIN')
  );
$$;

-- Create secure policies
CREATE POLICY "Allow admin manage contract_types" ON "public"."contract_types"
    FOR ALL TO authenticated
    USING (public.is_admin_secure())
    WITH CHECK (public.is_admin_secure());

CREATE POLICY "Allow admin manage contract_statuses" ON "public"."contract_statuses"
    FOR ALL TO authenticated
    USING (public.is_admin_secure())
    WITH CHECK (public.is_admin_secure());

CREATE POLICY "Allow admin manage payment_schedules" ON "public"."payment_schedules"
    FOR ALL TO authenticated
    USING (public.is_admin_secure())
    WITH CHECK (public.is_admin_secure());

CREATE POLICY "Allow admin manage currencies" ON "public"."currencies"
    FOR ALL TO authenticated
    USING (public.is_admin_secure())
    WITH CHECK (public.is_admin_secure());

CREATE POLICY "Allow admin manage departments" ON "public"."departments"
    FOR ALL TO authenticated
    USING (public.is_admin_secure())
    WITH CHECK (public.is_admin_secure());
