-- ==========================================================================
-- FIX CRITICAL SECURITY ISSUES - Database Linter Report
-- ==========================================================================

-- 1. ENABLE RLS ON PROFILES TABLE (Critical Issue)
-- The profiles table has policies but RLS is disabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. ENABLE RLS ON BACKUP TABLE
-- The app_config_backup_final_cleanup table is public without RLS
ALTER TABLE public.app_config_backup_final_cleanup ENABLE ROW LEVEL SECURITY;

-- Add basic RLS policy for backup table (read-only for authenticated users)
CREATE POLICY "backup_table_read_only" ON public.app_config_backup_final_cleanup
FOR SELECT USING (auth.role() = 'authenticated');

-- 3. FIX SECURITY DEFINER VIEWS
-- Remove SECURITY DEFINER from views and use SECURITY INVOKER instead

-- Fix v_positions_active view
DROP VIEW IF EXISTS public.v_positions_active;
CREATE VIEW public.v_positions_active
WITH (security_invoker=true) AS
SELECT
    id,
    position_code,
    position_name,
    department_id,
    level_id,
    description,
    requirements,
    salary_range,
    is_active,
    created_at,
    updated_at
FROM public.positions
WHERE is_active = true;

-- Fix v_positions_complete view
DROP VIEW IF EXISTS public.v_positions_complete;
CREATE VIEW public.v_positions_complete
WITH (security_invoker=true) AS
SELECT
    p.id,
    p.position_code,
    p.position_name,
    p.department_id,
    d.department_name,
    p.level_id,
    l.level_name,
    p.description,
    p.requirements,
    p.salary_range,
    p.is_active,
    p.created_at,
    p.updated_at
FROM public.positions p
LEFT JOIN public.departments d ON p.department_id = d.id
LEFT JOIN public.levels l ON p.level_id = l.id;

-- Fix v_interviewers view
DROP VIEW IF EXISTS public.v_interviewers;
CREATE VIEW public.v_interviewers
WITH (security_invoker=true) AS
SELECT
    id,
    full_name,
    email,
    department_id,
    is_active
FROM public.profiles
WHERE is_active = true
AND role IN ('admin', 'hr_admin', 'interviewer');

-- Fix v_hr_contacts view
DROP VIEW IF EXISTS public.v_hr_contacts;
CREATE VIEW public.v_hr_contacts
WITH (security_invoker=true) AS
SELECT
    id,
    full_name,
    email,
    phone,
    department_id,
    is_active
FROM public.profiles
WHERE is_active = true
AND role IN ('admin', 'hr_admin');

-- 4. GRANT APPROPRIATE PERMISSIONS
-- Grant SELECT permissions on views to authenticated users
GRANT SELECT ON public.v_positions_active TO authenticated;
GRANT SELECT ON public.v_positions_complete TO authenticated;
GRANT SELECT ON public.v_interviewers TO authenticated;
GRANT SELECT ON public.v_hr_contacts TO authenticated;

-- 5. AUDIT LOG
-- Log this security fix
INSERT INTO public.app_config (config_key, config_value, description, is_active)
VALUES (
    'security_fix_20250920',
    '{"fixed_issues": ["rls_enabled_profiles", "rls_enabled_backup", "fixed_security_definer_views"], "timestamp": "2025-09-20T07:00:00Z"}',
    'Security fixes applied for database linter issues',
    true
) ON CONFLICT (config_key) DO UPDATE SET
    config_value = EXCLUDED.config_value,
    updated_at = now();

-- 6. VERIFY SECURITY SETTINGS
-- Create a view to monitor RLS status
CREATE OR REPLACE VIEW public.v_security_status AS
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    CASE WHEN rowsecurity THEN 'SECURE' ELSE 'VULNERABLE' END as status
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'app_config_backup_final_cleanup', 'company_contacts', 'email_templates')
ORDER BY tablename;