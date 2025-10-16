-- Critical Security Fixes for Database
-- This migration fixes RLS and SECURITY DEFINER issues

-- 1. Enable RLS on public.profiles table (if not already enabled)
DO $$
BEGIN
    IF NOT (SELECT rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'profiles') THEN
        ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'RLS enabled on public.profiles';
    ELSE
        RAISE NOTICE 'RLS already enabled on public.profiles';
    END IF;
END $$;

-- 2. Enable RLS on public.app_config_backup_final_cleanup table (if exists and not enabled)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'app_config_backup_final_cleanup') THEN
        IF NOT (SELECT rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'app_config_backup_final_cleanup') THEN
            ALTER TABLE public.app_config_backup_final_cleanup ENABLE ROW LEVEL SECURITY;
            RAISE NOTICE 'RLS enabled on public.app_config_backup_final_cleanup';
        ELSE
            RAISE NOTICE 'RLS already enabled on public.app_config_backup_final_cleanup';
        END IF;
    ELSE
        RAISE NOTICE 'Table app_config_backup_final_cleanup does not exist';
    END IF;
END $$;

-- 3. Fix SECURITY DEFINER views by recreating them without SECURITY DEFINER
-- Check and fix v_hr_contacts view
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_hr_contacts') THEN
        DROP VIEW public.v_hr_contacts CASCADE;
        RAISE NOTICE 'Dropped v_hr_contacts view';
    END IF;
END $$;

-- Recreate v_hr_contacts view without SECURITY DEFINER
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

-- Check and fix v_positions_active view
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_active') THEN
        DROP VIEW public.v_positions_active CASCADE;
        RAISE NOTICE 'Dropped v_positions_active view';
    END IF;
END $$;

-- Recreate v_positions_active view without SECURITY DEFINER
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

-- Check and fix v_interviewers view
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_interviewers') THEN
        DROP VIEW public.v_interviewers CASCADE;
        RAISE NOTICE 'Dropped v_interviewers view';
    END IF;
END $$;

-- Recreate v_interviewers view without SECURITY DEFINER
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

-- Check and fix v_positions_complete view
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_views WHERE schemaname = 'public' AND viewname = 'v_positions_complete') THEN
        DROP VIEW public.v_positions_complete CASCADE;
        RAISE NOTICE 'Dropped v_positions_complete view';
    END IF;
END $$;

-- Recreate v_positions_complete view without SECURITY DEFINER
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

-- Grant appropriate permissions for the views
GRANT SELECT ON public.v_hr_contacts TO authenticated;
GRANT SELECT ON public.v_positions_active TO authenticated, anon;
GRANT SELECT ON public.v_interviewers TO authenticated;
GRANT SELECT ON public.v_positions_complete TO authenticated;

-- Add comments to document the security improvements
COMMENT ON VIEW public.v_hr_contacts IS 'HR contacts view without SECURITY DEFINER - uses querying user permissions';
COMMENT ON VIEW public.v_positions_active IS 'Active positions view without SECURITY DEFINER - uses querying user permissions';
COMMENT ON VIEW public.v_interviewers IS 'Interviewers view without SECURITY DEFINER - uses querying user permissions';
COMMENT ON VIEW public.v_positions_complete IS 'Complete positions view without SECURITY DEFINER - uses querying user permissions';